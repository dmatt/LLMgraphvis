import InputPanel from '../InputPanel';

export default function InputPanelExample() {
  return (
    <div className="h-screen">
      <InputPanel
        onExtract={(text) => console.log('Extract triggered with:', text)}
        isLoading={false}
      />
    </div>
  );
}
