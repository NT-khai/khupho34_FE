import type { Metadata } from "next";
import PostsWorkspace from "./posts-workspace";

export const metadata: Metadata = { title: "Bài viết | Quản trị Khu phố 34" };

export default function PostsPage() {
  return <PostsWorkspace />;
}
