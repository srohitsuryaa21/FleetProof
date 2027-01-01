variable "prefix" { type = string }
variable "region" { type = string }
variable "operator_cidr" { type = string }
variable "tags" { type = map(string) }
resource "azurerm_resource_group" "lab" {
  name     = "${var.prefix}-rg"
  location = var.region
  tags     = var.tags
}
resource "azurerm_kubernetes_cluster" "lab" {
  name                      = "${var.prefix}-aks"
  resource_group_name       = azurerm_resource_group.lab.name
  location                  = azurerm_resource_group.lab.location
  dns_prefix                = var.prefix
  sku_tier                  = "Free"
  tags                      = var.tags
  oidc_issuer_enabled       = true
  workload_identity_enabled = true
  api_server_access_profile {
    authorized_ip_ranges = [var.operator_cidr]
  }
  network_profile {
    network_plugin      = "azure"
    network_plugin_mode = "overlay"
    network_policy      = "azure"
  }
  identity { type = "SystemAssigned" }
  default_node_pool {
    name       = "system"
    vm_size    = "Standard_D2as_v4"
    node_count = 2
    tags       = var.tags
  }
}
output "cluster" { value = azurerm_kubernetes_cluster.lab.name }
output "group" { value = azurerm_resource_group.lab.name }
