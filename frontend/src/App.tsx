import { AuthProvider, useAuth } from "./auth";
import AuthPage from "./AuthPage";
import Closet from "./Closet";

function Shell() {
  const { user, loading, signOut } = useAuth();

  if (loading) return <p className="center">Loading...</p>;
  if (!user) return <AuthPage />;

  return (
    <>
      <header className="topbar">
        <h1>MyWardrobe</h1>
        <div className="topbar-right">
          <span>{user.email}</span>
          <button onClick={signOut}>Log out</button>
        </div>
      </header>
      <main className="container">
        <Closet />
      </main>
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Shell />
    </AuthProvider>
  );
}