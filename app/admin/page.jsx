import SpaShell from "../_components/spa-shell.jsx";

export const metadata = {
  manifest: "/painel.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Cherry",
  },
  other: {
    "apple-mobile-web-app-capable": "yes",
  },
};

export default function AdminPage() {
  return <SpaShell />;
}
