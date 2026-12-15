import type { Metadata } from "next";
import { HomePage, homeMetadata } from "./home-page";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return homeMetadata("id");
}

export default function DefaultHomePage() {
  return <HomePage locale="id" />;
}
