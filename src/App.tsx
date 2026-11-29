import { About } from "./About";
import { OFFICE_QA_DISCOUNT_PATH, OfficeQaDiscount } from "./OfficeQaDiscount";

export const ABOUT_PATH = "/about";

function isAbout(path: string): boolean {
  return path.replace(/\/+$/, "") === ABOUT_PATH;
}

/** The home page (brand name and a link to About) or the About page. */
export function App({ path }: { path?: string }) {
  const current = path ?? window.location.pathname;
  if (current.replace(/\/+$/, "") === OFFICE_QA_DISCOUNT_PATH) {
    return <OfficeQaDiscount />;
  }
  if (isAbout(current)) return <About />;
  return (
    <main className="stage">
      <nav className="topnav" aria-label="เมนูหลัก">
        <a href={ABOUT_PATH} lang="th">
          เกี่ยวกับเรา
        </a>
      </nav>
      <h1 className="brand">Devtronians</h1>
    </main>
  );
}
