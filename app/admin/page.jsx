import SpaShell from "../_components/spa-shell.jsx";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Painel | Cherry Closet",
  manifest: "/painel.webmanifest",
  robots: {
    index: false,
    follow: false,
    googleBot: { index: false, follow: false },
  },
  appleWebApp: {
    capable: true,
    title: "Cherry",
  },
  other: {
    "apple-mobile-web-app-capable": "yes",
  },
};

export default async function AdminPage({ searchParams }) {
  const sp = await searchParams;
  const tab = typeof sp?.tab === "string" ? sp.tab : "";
  return <SpaShell route="admin" initialTab={tab} />;
}
