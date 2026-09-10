import { pageCopy } from '@/config/copy';

export const teamCopy = {
  page: {
    title: pageCopy.organizations.title,
    description: pageCopy.organizations.description,
  },
  actions: {
    newProject: 'New project',
    inviteMember: 'Invite member',
    manage: 'Manage',
    create: 'Create',
    selectProject: 'Select',
    clearProject: 'Clear',
  },
  organization: {
    title: 'Active organization',
    description: 'Workspace that owns projects, members, and invitations.',
    slugLabel: 'Slug',
  },
  projects: {
    title: 'Projects',
    description: 'Projects isolate queues, jobs, and API keys within this organization.',
    empty: 'No projects yet.',
    columns: {
      name: 'Name',
      slug: 'Slug',
      id: 'Project ID',
      action: 'Action',
    },
  },
  members: {
    title: 'Members',
    description: 'People with access to this organization.',
    empty: 'No members returned.',
    makeOwner: 'Make owner',
    makeMember: 'Make member',
    transfer: 'Transfer',
    remove: 'Remove',
    transferConfirm: 'Transfer ownership to this member?',
    removeConfirm: 'Remove this member from the organization?',
    columns: {
      member: 'Member',
      role: 'Role',
      actions: 'Actions',
    },
  },
  invitations: {
    title: 'Invitations',
    description: 'Pending invites awaiting acceptance.',
    empty: 'No pending invitations.',
    revoke: 'Revoke',
    columns: {
      email: 'Email',
      role: 'Role',
      expires: 'Expires',
      actions: 'Actions',
    },
  },
  inviteDialog: {
    title: 'Invite member',
    emailLabel: 'Email',
    emailPlaceholder: 'teammate@company.com',
    roleLabel: 'Role',
    cancel: 'Cancel',
    submit: 'Send invite',
    roles: [
      { value: 'member', label: 'Member' },
      { value: 'owner', label: 'Owner' },
    ] as const,
  },
  emptyOrg: {
    title: 'Select an organization',
    description: 'Team management requires an active organization.',
  },
} as const;

export const projectModalCopy = {
  create: {
    title: 'Create project',
    descriptionPrefix: 'Projects isolate queues, workers, jobs, and API keys within',
    nameLabel: 'Project name',
    namePlaceholder: 'e.g. Staging, Background workers',
    slugLabel: 'Generated slug',
    tip: 'You can switch between projects or choose “All projects” anytime.',
    cancel: 'Cancel',
    submit: 'Create project',
    submitting: 'Creating…',
  },
  manage: {
    title: 'Manage projects',
    orgLabel: 'Organization',
    newProject: 'New project',
    empty: 'No projects found in this organization. Create your first project to get started.',
    active: 'Active',
    select: 'Select',
    selected: 'Selected',
    allProjects: 'Select “All projects”',
    done: 'Done',
    confirmDelete: 'Confirm',
    cancel: 'Cancel',
  },
} as const;
