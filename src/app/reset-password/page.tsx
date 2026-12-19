import { ResetPasswordForm } from "@/components/ResetPasswordForm";

export const metadata = {
  title: "Reset Password — Ticked",
};

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const params = await searchParams;
  return <ResetPasswordForm token={params.token} />;
}
