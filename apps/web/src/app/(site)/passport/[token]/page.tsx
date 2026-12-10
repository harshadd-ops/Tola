import { redirect } from "next/navigation";

export default async function PassportRedirectPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  redirect(`/lender/passport/${encodeURIComponent(token)}`);
}
