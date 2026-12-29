import { getCollection, getEntry, type CollectionEntry } from 'astro:content';
import { emptyPages } from './empty-pages.mjs';
import { isPreview } from './launch-guard.mjs';

const byOrder = (a: { data: { order: number } }, b: { data: { order: number } }) => a.data.order - b.data.order;

export type Project = CollectionEntry<'projects'> & { job: string };

/** Every project, with the name of its job taken from the service it belongs to. */
export async function getProjects(): Promise<Project[]> {
  const jobs = new Map((await getCollection('services')).map(({ id, data }) => [id, data.job]));
  return (await getCollection('projects')).sort(byOrder).map((project) => ({ ...project, job: jobs.get(project.data.service.id) ?? '' }));
}

export const getServices = async () => (await getCollection('services')).sort(byOrder);
export const getTeam = async () => (await getCollection('team')).sort(byOrder);

/** The lead story comes first, then the newest. Drafts stay out of the public site. */
export const getPosts = async () =>
  (await getCollection('blog', ({ data }) => isPreview || !data.draft)).sort(
    (a, b) => Number(b.data.lead) - Number(a.data.lead) || b.data.date.getTime() - a.data.date.getTime() || b.id.localeCompare(a.id),
  );

export async function getPair() {
  const pair = await getEntry('compare', 'pair');
  return pair?.data.show ? pair.data : undefined;
}

/** Pages without content are left out of the menu. */
export const menu = [
  { label: 'Our work', id: 'work' },
  { label: 'Services', id: 'services' },
  { label: 'Our team', id: 'team' },
  { label: 'Blog', id: 'blog' },
  { label: 'Contact', id: 'contact' },
].filter(({ id }) => !emptyPages.includes(id));

/** The window opens before the last word: "Carpentry and [window] joinery". */
export function splitName(name: string): [string, string] {
  const at = name.lastIndexOf(' ');
  return at < 0 ? [name, ''] : [name.slice(0, at), name.slice(at + 1)];
}

/** Text written in the editor: a blank line starts a new paragraph. */
export const paragraphs = (text: string) => text.split(/\n\s*\n/).map((part) => part.trim()).filter(Boolean);
