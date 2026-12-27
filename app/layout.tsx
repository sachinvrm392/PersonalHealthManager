import "./style.css";
export const metadata = {
  title: "BreatheWell COPD",
  icons: { icon: "/lungs.svg" },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(function(){var s;try{s=localStorage.getItem('phm-theme')}catch{}document.documentElement.dataset.theme=s==='light'||s==='dark'?s:matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'})()",
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
