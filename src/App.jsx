import { Footer, HowItWorks, Navbar, Transactions, Welcome } from "./components";

const App = () => (
  <div className="min-h-screen">
    <Navbar />
    <main>
      <Welcome />
      <HowItWorks />
      <Transactions />
    </main>
    <Footer />
  </div>
);

export default App;
