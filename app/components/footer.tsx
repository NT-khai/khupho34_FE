import Image from "next/image";
import Link from "next/link";
import Icon from "./ui-icon";

const policyLinks = [
  ["/chinh-sach-bao-mat", "Chính sách bảo mật"],
  ["/quyen-rieng-tu", "Quyền riêng tư"],
  ["/dieu-khoan-nguoi-dung", "Điều khoản người dùng"],
] as const;

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div className="footer-main">
          <div className="footer-brand">
            <Image src="/logo.webp" width={48} height={48} alt="" />
            <div>
              <strong>Khu phố 34</strong>
              <p>Phường Thủ Đức</p>
            </div>
          </div>
          <Link className="footer-contact" href="/phan-anh">
            <Icon name="pin" /> Thông tin liên hệ
          </Link>
        </div>
        <div className="footer-legal">
          <nav aria-label="Chính sách và điều khoản">
            <ul className="footer-policies" role="list">
              {policyLinks.map(([href, label], index) => (
                <li key={href}>
                  {index > 0 && <span aria-hidden="true">•</span>}
                  <Link href={href}>{label}</Link>
                </li>
              ))}
            </ul>
          </nav>
          <p>© 2026 Bản quyền thuộc về Khu Phố 34 - phường Thủ Đức</p>
        </div>
      </div>
    </footer>
  );
}
