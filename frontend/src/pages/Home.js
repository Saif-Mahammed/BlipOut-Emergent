import { Page } from "@/components/Motion";
import Hero from "@/components/Hero";
import Categories from "@/components/Categories";
import ProductRail from "@/components/ProductRail";
import PromoBanner from "@/components/PromoBanner";

export default function Home() {
  return (
    <Page testid="page-home">
      <Hero />
      <Categories />
      <ProductRail kind="trending" />
      <PromoBanner />
    </Page>
  );
}
