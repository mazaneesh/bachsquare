import meta from "../content/meta.json";

export default function Apply() {
  return (
    <div className="mx-auto max-w-page px-5 py-24">
      <h1 className="text-h2">{meta.routes["/apply"].title}</h1>
    </div>
  );
}
