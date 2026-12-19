import { VerifyEmailView } from "@/components/VerifyEmailView";

export const metadata = {
  title: "Verify Email — Ticked",
};

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const params = await searchParams;
  return <VerifyEmailView token={params.token} />;
}
