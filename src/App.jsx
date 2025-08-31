import { Navbar, Welcome, Footer, Services, Transactions } from "./components";
import { TransactionsProvider } from "./context/TransactionContext"; // import the context provider
import './App.css';

const App = () => (
  <TransactionsProvider> {/* Wrap the whole app */}
    <div className="min-h-screen">
      <div className="gradient-bg-welcome">
        <Navbar />
        <Welcome />
      </div>
      <Services />
      <Transactions />
      <Footer />
    </div>
  </TransactionsProvider>
);

export default App;
