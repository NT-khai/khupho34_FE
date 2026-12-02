import Link from "next/link";
import Icon from "@/app/components/ui-icon";
import { adminNavigation } from "./admin-navigation";
import styles from "./admin.module.css";

export default function AdminHome() {
  return (
    <section aria-labelledby="overview">
      <h1 id="overview">Tổng quan quản trị</h1>
      <div className={styles.shortcuts}>
        {adminNavigation.slice(1).map(({ path, label, icon }) => (
          <Link href={path} key={path}><Icon name={icon} />{label}</Link>
        ))}
      </div>
    </section>
  );
}
