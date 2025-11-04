import AppHeader from '../AppHeader';

export default function AppHeaderExample() {
  return (
    <div className="w-full">
      <AppHeader
        onClear={() => console.log('Clear graph')}
        onDownload={() => console.log('Download graph')}
        hasGraph={true}
      />
    </div>
  );
}
