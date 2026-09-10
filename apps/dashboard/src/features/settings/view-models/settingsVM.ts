export interface SettingsOrgVM {
  id: string;
  name: string;
  slug: string;
  role: 'owner' | 'member';
  createdAt: string;
}

export interface SettingsProjectVM {
  id: string;
  name: string;
  slug: string;
  isDefault: boolean;
}

export interface SettingsHubVM {
  org: SettingsOrgVM;
  projects: SettingsProjectVM[];
  isLoading: boolean;
  error?: string;
}
