import { notFound } from "next/navigation";
import FeedbacksManager from "../feedbacks-manager";
import ResourceManager from "../resource-manager";
import { resources } from "../resources";

export default async function ResourcePage({ params }: PageProps<"/admin/[resource]">) {
  const { resource } = await params;
  if (!Object.hasOwn(resources, resource)) notFound();
  if (resource === "feedbacks") return <FeedbacksManager />;
  return <ResourceManager key={resource} resource={resources[resource as keyof typeof resources]} path={resource} />;
}
