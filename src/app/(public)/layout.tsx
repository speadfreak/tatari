import { Navbar, type NavUser } from "@/components/site/navbar";
import { Footer } from "@/components/site/footer";
import { getSessionUser } from "@/lib/auth";

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  const navUser: NavUser = user ? { name: user.name, role: user.role } : null;
  return (
    <>
      <Navbar user={navUser} />
      <main id="main">{children}</main>
      <Footer />
    </>
  );
}
