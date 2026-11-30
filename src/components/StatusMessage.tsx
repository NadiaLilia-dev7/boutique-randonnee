interface StatusMessageProps {
  status: "loading" | "error";
}

function StatusMessage({ status }: StatusMessageProps) {
  if (status === "error") {
    return (
      <p role="alert" className="mt-8 text-center text-red-700">
        Impossible de charger les produits. Réessaie dans quelques instants.
      </p>
    );
  }

  return (
    <p role="status" className="mt-8 text-center text-stone-600">
      Chargement des produits…
    </p>
  );
}

export default StatusMessage;
