import facts from '../content/site.json';

export const site = facts as {
  name: string;
  phone: string | null;
  email: string | null;
  areas: string | null;
  formConnected: boolean;
};

export const menu = [
  { label: 'Our work', id: 'work' },
  { label: 'Services', id: 'services' },
  { label: 'Our team', id: 'team' },
  { label: 'Blog', id: 'blog' },
  { label: 'Contact', id: 'contact' },
];
