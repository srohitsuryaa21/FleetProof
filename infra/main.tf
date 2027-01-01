terraform {
  required_version = ">= 1.7, < 2.0"
  required_providers {
    azurerm = {
      source  = "hashicorp/azurerm"
      version = "~> 4.81"
    }
  }
}
provider "azurerm" {
  features {}
  resource_provider_registrations = "none"
}
variable "region" {
  default = "eastus"
}
variable "prefix" {
  default = "fleetproof"
  validation {
    condition     = can(regex("^[a-z][a-z0-9]{3,15}$", var.prefix))
    error_message = "Use 4-16 lowercase alphanumeric characters starting with a letter."
  }
}
variable "cost_center" {
  type = string
  validation {
    condition     = length(trimspace(var.cost_center)) > 0
    error_message = "Provide a cost center."
  }
}
variable "operator_cidr" {
  type = string
  validation {
    condition     = can(cidrnetmask(var.operator_cidr)) && endswith(var.operator_cidr, "/32")
    error_message = "Restrict the API to your public IPv4 address with /32."
  }
}
module "fleet" {
  source        = "./cluster"
  prefix        = var.prefix
  region        = var.region
  operator_cidr = var.operator_cidr
  tags          = { project = var.prefix, costCenter = var.cost_center, environment = "lab" }
}
output "cluster" { value = module.fleet.cluster }
output "group" { value = module.fleet.group }
