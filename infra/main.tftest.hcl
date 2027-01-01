mock_provider "azurerm" {}
variables {
  cost_center   = "devex"
  operator_cidr = "192.0.2.1/32"
}
run "plan" {
  command = plan
  assert {
    condition     = output.cluster == "fleetproof-aks" && output.group == "fleetproof-rg"
    error_message = "Unexpected resource names"
  }
}
run "reject_public_api" {
  command = plan
  variables { operator_cidr = "0.0.0.0/0" }
  expect_failures = [var.operator_cidr]
}
run "reject_untagged" {
  command = plan
  variables { cost_center = " " }
  expect_failures = [var.cost_center]
}
