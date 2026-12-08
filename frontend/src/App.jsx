import { useEffect, useState } from "react";
import axios from "axios";

function App() {
  const [message, setMessage] = useState("Loading...");

  useEffect(() => {
    const getTestMessage = async () => {
      try {
        const response = await axios.get("/api/v1/test/");
        if (response.status === 200) {
          setMessage(response.data.message);
        }
      } catch (error) {
        console.error(error);
        setMessage("Could not reach the RepLog API");
      }
    };
    getTestMessage();
  }, []);

  return (
    <main style={{ padding: "2rem" }}>
      <h1>RepLog</h1>
      <p>{message}</p>
    </main>
  );
}

export default App;
