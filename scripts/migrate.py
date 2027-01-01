"""Rehearse a Git migration between local paths, with no writes to the source."""
from pathlib import Path
import subprocess
import argparse
import tempfile


def git(*args):
    return subprocess.check_output(['git', *map(str,args)], text=True).strip()


def migrate(source, target):
    source, target = source.resolve(strict=True), target.resolve()
    if target.exists() or source in target.parents:
        raise ValueError('Choose a new target outside the source')
    refs = git('-C',source,'show-ref')
    branch = git('-C',source,'symbolic-ref','HEAD')
    git('clone','--mirror','--no-local',source,target)
    # Detach mirror settings without deleting refs.
    git('-C',target,'config','--remove-section','remote.origin')
    git('-C',target,'fsck','--full')
    if refs != git('-C',target,'show-ref') or branch != git('-C',target,'symbolic-ref','HEAD'):
        raise RuntimeError('Reference mismatch; do not cut over')
    with tempfile.TemporaryDirectory() as test:
        git('clone','--no-local',target,test)
        if git('-C',test,'rev-parse','HEAD') != git('-C',source,'rev-parse','HEAD'):
            raise RuntimeError('Fresh checkout mismatch')
    print(f'Verified {len(refs.splitlines())} refs, {branch}, full fsck and independent checkout.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source',type=Path)
    parser.add_argument('new_target',type=Path)
    args = parser.parse_args()
    migrate(args.source,args.new_target)
