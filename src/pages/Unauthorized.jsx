

const Unauthorized = () => {
  return (
    <section className="empty-state">
      <h1>Accès refusé</h1>
      <img
        src="https://images.unsplash.com/photo-1676658885396-b8f24b7af314?w=800&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8Mnx8QWNjZXNzJTIwZGVuaWVkZWR8ZW58MHx8MHx8fDA%3D"
        alt="Illustration accès refusé"
      />
      <p>Vous n'avez pas l'autorisation d'afficher cette page.</p>
    </section>
  );
};

export default Unauthorized;
