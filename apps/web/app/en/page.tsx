import type { Metadata } from "next";
import { HomePage, homeMetadata } from "../home-page";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return homeMetadata("en");
}

export default function EnglishHomePage() {
  return <HomePage locale="en" />;
}
