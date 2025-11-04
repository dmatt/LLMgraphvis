import LoadingState from '../LoadingState';

export default function LoadingStateExample() {
  return (
    <div className="h-screen w-full bg-background">
      <LoadingState message="Building graph..." />
    </div>
  );
}
