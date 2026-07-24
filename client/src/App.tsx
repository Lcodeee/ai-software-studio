import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";


type Message = {
  role: "user" | "assistant";
  content: string;
};


function App() {
  const [idea, setIdea] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);

  async function generateProject() {

    if (!idea.trim()) {
      return;
    }

    const userMessage: Message = {
      role: "user",
      content: idea
    };


    setMessages(prev => [
      ...prev,
      userMessage
    ]);


    setLoading(true);


    try {
      const response = await fetch(
        "http://localhost:3000/api/chat",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            message: idea
          })
        }
      );


      const data = await response.json();


      const assistantMessage: Message = {
        role: "assistant",
        content: data.reply
      };

      setMessages(prev => [
        ...prev,
        assistantMessage
      ]);


    } catch (error) {

      console.error(error);

    } finally {

      setLoading(false);
    }

  }



  return (
    <div>

      <h1>
        AI Software Studio
      </h1>


      <h3>
        Describe the product you want to build
      </h3>


      <textarea

        value={idea}

        onChange={
          e => setIdea(e.target.value)
        }

        placeholder="Example: Online food delivery system"

        rows={5}

        cols={50}

      />


      <br />


      <button

        onClick={generateProject}

        disabled={loading}

      >

        {
          loading
            ? "Analyzing..."
            : "Start AI Analysis"
        }

      </button>



      <hr />



      {
        messages.map(
          (message, index) => (

            <div key={index}>

              <strong>
                {
                  message.role === "user"
                    ? "You"
                    : "AI Architect"
                }
              </strong>


              {/* <p>
                {
                  message.content
                }
              </p> */}

              <div className="ai-response">

                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                >
                  {
                    message.content
                  }
                </ReactMarkdown>

              </div>


            </div>

          )
        )
      }


    </div>
  );
}


export default App;