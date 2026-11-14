import { Logo } from "@/components/Header";

export default function Footer() {
  return (
    <footer data-testid="footer" className="border-t">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-12 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
        <div>
          <Logo />
          <p className="mt-3 max-w-sm text-sm text-muted-foreground">Hyperlocal shopping, delivered in minutes from stores in your neighbourhood.</p>
        </div>
        <p className="text-xs text-muted-foreground">© 2026 Blipout · Prototype — products, checkout and delivery are simulated.</p>
      </div>
    </footer>
  );
}
