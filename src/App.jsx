import { Footer, HowItWorks, Navbar, RequestPayment, Transactions, Welcome } from "./components";

const App = () => (
  <div className="min-h-screen">
    <Navbar />
    <main>
      <Welcome />
      <RequestPayment />
      <Transactions />
      <HowItWorks />
    </main>
    <Footer />
  </div>
);

export default App;
