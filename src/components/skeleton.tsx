export function PageSkeleton() {
  return (
    <div aria-busy="true" className="animate-pulse px-5 pt-16">
      <div className="aspect-square w-full bg-plate" />
      <div className="mt-6 h-3 w-24 bg-creme" />
      <div className="mt-3 h-6 w-48 bg-creme" />
      <div className="mt-2 h-4 w-32 bg-creme" />
    </div>
  );
}
