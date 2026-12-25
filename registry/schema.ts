type RegistryItemType = "registry:component" | "registry:hook" | "registry:lib";

export interface RegistryEntry {
  name: string;
  type: RegistryItemType;
  description?: string;
  dependencies?: string[];
  devDependencies?: string[];
  registryDependencies?: string[];
  files: { path: string; type: RegistryItemType }[];
}

export type Registry = RegistryEntry[];
