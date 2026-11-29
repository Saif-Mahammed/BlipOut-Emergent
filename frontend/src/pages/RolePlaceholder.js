import { Link } from "react-router-dom";
import { Monogram } from "@/components/Primitives";

export default function RolePlaceholder({ title, testid }) {
  return (
    <div data-testid={testid} className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-4 pb-28 text-center">
      <Monogram name={title} className="h-16 w-16 rounded-2xl" />
      <h1 className="mt-6 text-2xl font-semibold tracking-tight text-slate-900">{title}</h1>
      <p className="mt-2 text-sm text-slate-500">This workspace is coming in the next release.</p>
      <Link to="/" data-testid={`${testid}-back`} className="mt-6 text-sm font-medium text-slate-900 underline-offset-4 hover:underline">Back to shop</Link>
    </div>
  );
}
