import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import Icon from "../../components/ui-icon";
import { organizations } from "../../organizations";

type NewsPageProps = PageProps<"/tin-tuc/[slug]">;

async function getOrganization(params: NewsPageProps["params"]) {
  const { slug } = await params;
  const organization = organizations.find((item) => item.slug === slug);
  if (!organization) notFound();
  return organization;
}

export function generateStaticParams() {
  return organizations.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: NewsPageProps): Promise<Metadata> {
  const { name } = await getOrganization(params);
  return {
    title: `Tin tức ${name} | Khu phố 34`,
    description: `Tin tức và hoạt động của ${name} tại Khu phố 34, phường Thủ Đức.`,
  };
}

export default async function NewsPage({ params }: NewsPageProps) {
  const organization = await getOrganization(params);

  return (
    <div className="container news-page">
      <nav aria-label="Đường dẫn" className="news-breadcrumb">
        <Link href="/">Trang chủ</Link>
        <span aria-hidden="true">/</span>
        <span>Tin tức</span>
      </nav>
      <header className="panel news-heading">
        <Image src={organization.logo} width={76} height={76} alt="" />
        <h1>{organization.name}</h1>
      </header>
      <section aria-labelledby="latest-news">
        <h2 id="latest-news" className="section-title">Tin tức và hoạt động</h2>
        <div className="panel notice-panel">
          <span className="icon-tile red"><Icon name="file" /></span>
          <div>
            <h3>Chưa có bài viết</h3>
            <p>Tin tức của {organization.name} sẽ hiển thị tại đây sau khi được đăng tải.</p>
          </div>
        </div>
      </section>
    </div>
  );
}
