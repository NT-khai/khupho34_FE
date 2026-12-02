import Image from "next/image";
import Link from "next/link";
import Icon from "./ui-icon";

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div className="footer-brand">
          <Image src="/logo.webp" width={48} height={48} alt="" />
          <div>
            <strong>Khu phố 34</strong>
            <p>Phường Thủ Đức</p>
          </div>
        </div>
        <Link href="/phan-anh">
          <Icon name="pin" /> Thông tin liên hệ
        </Link>
      </div>
    </footer>
  );
}
