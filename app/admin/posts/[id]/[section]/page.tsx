import Link from "next/link";
import { notFound } from "next/navigation";
import ResourceManager from "../../../resource-manager";
import { postResources } from "../../../resources";
import styles from "../../../admin.module.css";

export default async function PostResourcePage({ params }: PageProps<"/admin/posts/[id]/[section]">) {
  const { id, section } = await params;
  if (!/^[1-9]\d{0,19}$/.test(id) || !Object.hasOwn(postResources, section)) notFound();
  const path = "posts/" + id + "/" + section;
  return <div className={styles.section}>
    <Link className={styles.link} href="/admin/posts">← Bài viết</Link>
    <ResourceManager key={path} resource={postResources[section as keyof typeof postResources]} path={path} />
  </div>;
}
