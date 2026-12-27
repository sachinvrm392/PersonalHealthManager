import "./style.css";
export const metadata = {
  title: "BreatheWell COPD",
  icons: { icon: "/lungs.svg" },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
