import Image from "next/image";
import Link from "next/link";
import { organizations } from "../organizations";

export default function OrganizationLinks() {
  return (
    <ul className="organization-grid">
      {organizations.map(({ slug, logo, name }) => (
        <li key={slug}>
          <Link className="panel organization" href={`/tin-tuc/${slug}`}>
            <Image src={logo} width={54} height={54} alt="" />
            <strong>{name}</strong>
          </Link>
        </li>
      ))}
    </ul>
  );
}
