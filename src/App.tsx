import React, { useState, useEffect } from "react";
import {
  Layout,
  Menu,
  Button,
  Card,
  Typography,
  Spin,
  Input,
  message,
  ConfigProvider,
  Alert,
  Tag,
  Radio,
} from "antd";
import {
  SoundOutlined,
  BulbOutlined,
  ReadOutlined,
  CoffeeOutlined,
  BookOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
} from "@ant-design/icons";
import axios from "axios";
import ReactMarkdown from "react-markdown";
import rehypeRaw from "rehype-raw";
import remarkGfm from "remark-gfm";
import "./App.css";

const { Header, Content, Sider } = Layout;
const { Title, Text } = Typography;
const { TextArea } = Input;

const LESSON_TOPICS = [
  { key: "chao-hoi", icon: <CoffeeOutlined />, label: "Chào hỏi cơ bản" },
  { key: "so-dem", icon: <ReadOutlined />, label: "Số đếm & Thời gian" },
  { key: "gia-dinh", icon: <BookOutlined />, label: "Gia đình" },
  { key: "am-thuc", icon: <CoffeeOutlined />, label: "Ẩm thực & Nhà hàng" },
  { key: "dong-tu", icon: <BulbOutlined />, label: "Động từ thường gặp" },
];

// Định nghĩa Interface cho Quiz
interface QuizItem {
  question: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
}

const App: React.FC = () => {
  const [activeTopic, setActiveTopic] = useState<string>("chao-hoi");
  const [lessonContent, setLessonContent] = useState<string>("");
  const [quizData, setQuizData] = useState<QuizItem[]>([]);
  const [userAnswers, setUserAnswers] = useState<Record<number, string>>({});
  const [quizSubmitted, setQuizSubmitted] = useState<boolean>(false);

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [customTextToSpeech, setCustomTextToSpeech] = useState<string>("");

  const fetchAILesson = async (topicKey: string) => {
    setIsLoading(true);
    setLessonContent("");
    setQuizData([]);
    setUserAnswers({});
    setQuizSubmitted(false);

    const topicName =
      LESSON_TOPICS.find((t) => t.key === topicKey)?.label ||
      "Tiếng Tây Ban Nha";

    // ÉP AI TRẢ VỀ JSON THAY VÌ TEXT THUẦN
    const prompt = `Đóng vai một giảng viên ngôn ngữ tâm huyết. Hãy soạn bài học tiếng Tây Ban Nha cho người Việt Nam về chủ đề: "${topicName}".
    BẮT BUỘC TRẢ VỀ KẾT QUẢ DƯỚI DẠNG JSON hợp lệ. Không thêm bất kỳ text nào nằm ngoài khối JSON.
    Cấu trúc JSON yêu cầu:
    {
      "lesson": "Nội dung bài học bằng Markdown bao gồm: 🎯 Mục tiêu, 📚 Từ vựng cốt lõi, 💬 Ngữ cảnh giao tiếp.",
      "quiz": [
        {
          "question": "Câu hỏi trắc nghiệm 1?",
          "options": ["A. Lựa chọn 1", "B. Lựa chọn 2", "C. Lựa chọn 3"],
          "correctAnswer": "A. Lựa chọn 1",
          "explanation": "Giải thích ngắn gọn tại sao chọn đáp án này."
        }
      ]
    }
    Lưu ý: "lesson" phải dùng Markdown. "quiz" phải có đúng 3 câu hỏi.`;

    try {
      const response = await axios.post(
        "https://groqprompt.netlify.app/api/ai",
        { prompt },
      );

      if (response.data && response.data.result) {
        // Bóc tách JSON an toàn (phòng hờ AI bọc trong ```json ... ```)
        const rawText = response.data.result;
        const jsonMatch = rawText.match(/\{[\s\S]*\}/);

        if (jsonMatch) {
          const parsedData = JSON.parse(jsonMatch[0]);
          setLessonContent(parsedData.lesson || "");
          setQuizData(parsedData.quiz || []);
        } else {
          message.error("Định dạng dữ liệu từ AI không đúng chuẩn JSON.");
        }
      } else {
        message.error("Không nhận được dữ liệu từ AI.");
      }
    } catch (error) {
      message.error("Lỗi khi gọi API AI hoặc parse JSON.");
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const playAudio = async (text: string) => {
    if (!text.trim()) {
      message.warning("Vui lòng nhập đoạn văn bản để đọc!");
      return;
    }
    setIsPlaying(true);
    try {
      const response = await axios.get(
        `https://googlespeak.netlify.app/api/tts?text=${encodeURIComponent(text)}&lang=es-ES`,
      );
      if (response.data && response.data.audioContent) {
        const audio = new Audio(response.data.audioContent);
        audio.play();
        audio.onended = () => setIsPlaying(false);
      } else {
        message.error("Không tải được audio.");
        setIsPlaying(false);
      }
    } catch (error) {
      message.error("Lỗi khi gọi API TTS.");
      console.error(error);
      setIsPlaying(false);
    }
  };

  // Xử lý chọn đáp án
  const handleAnswerSelect = (questionIndex: number, answer: string) => {
    if (!quizSubmitted) {
      setUserAnswers((prev) => ({ ...prev, [questionIndex]: answer }));
    }
  };

  // Nộp bài kiểm tra
  const submitQuiz = () => {
    if (Object.keys(userAnswers).length < quizData.length) {
      message.warning("Hãy trả lời hết các câu hỏi trước khi nộp bài nhé!");
      return;
    }
    setQuizSubmitted(true);

    // Tính điểm
    let score = 0;
    quizData.forEach((quiz, index) => {
      if (userAnswers[index] === quiz.correctAnswer) score++;
    });
    message.success(`Bạn đã đúng ${score}/${quizData.length} câu!`);
  };

  useEffect(() => {
    fetchAILesson(activeTopic);
  }, [activeTopic]);

  return (
    <ConfigProvider
      theme={{
        token: {
          colorPrimary: "#E07A5F",
          colorInfo: "#81B29A",
          borderRadius: 16,
          fontFamily: "'Lexend Deca', sans-serif",
          colorBgContainer: "#ffffff",
          colorTextBase: "#3D405B",
        },
        components: {
          Menu: {
            itemSelectedBg: "#FFF3F0",
            itemSelectedColor: "#E07A5F",
            itemBorderRadius: 12,
          },
          Card: {
            boxShadowTertiary: "0 10px 30px rgba(61, 64, 91, 0.05)",
          },
        },
      }}
    >
      <Layout style={{ minHeight: "100vh", background: "#fcfbf8" }}>
        <Header
          style={{
            background: "rgba(255, 255, 255, 0.8)",
            backdropFilter: "blur(10px)",
            borderBottom: "1px solid rgba(224, 122, 95, 0.1)",
            display: "flex",
            alignItems: "center",
            padding: "0 32px",
            position: "sticky",
            top: 0,
            zIndex: 10,
          }}
        >
          <Title
            level={4}
            style={{ color: "#E07A5F", margin: 0, fontWeight: 700 }}
          >
            <BookOutlined style={{ marginRight: "8px" }} />
            Español Studio
          </Title>
        </Header>

        <Layout
          style={{
            background: "transparent",
            maxWidth: "1200px",
            margin: "0 auto",
            width: "100%",
          }}
        >
          <Sider
            width={260}
            style={{ background: "transparent", padding: "24px 16px 24px 0" }}
          >
            <Text
              type="secondary"
              style={{
                paddingLeft: "16px",
                fontSize: "12px",
                fontWeight: 600,
                textTransform: "uppercase",
                letterSpacing: "1px",
              }}
            >
              Lộ trình học
            </Text>
            <Menu
              mode="inline"
              selectedKeys={[activeTopic]}
              onClick={(e) => setActiveTopic(e.key)}
              items={LESSON_TOPICS}
              style={{
                borderRight: 0,
                background: "transparent",
                marginTop: "12px",
              }}
            />
          </Sider>

          <Layout
            style={{ background: "transparent", padding: "24px 0 24px 16px" }}
          >
            <Content>
              <div
                style={{
                  display: "flex",
                  gap: "24px",
                  flexWrap: "wrap",
                  alignItems: "flex-start",
                }}
              >
                {/* Khu vực Bài giảng & Quiz */}
                <div
                  style={{
                    flex: "2 1 500px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "24px",
                  }}
                >
                  {/* Card Bài giảng Markdown */}
                  <Card bordered={false} style={{ borderRadius: "20px" }}>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: "16px",
                      }}
                    >
                      <span
                        style={{
                          fontSize: "1.2rem",
                          fontWeight: 600,
                          color: "#3d405b",
                        }}
                      >
                        Tài liệu bài giảng
                      </span>
                      <Tag
                        color="#FFF3F0"
                        style={{
                          color: "#E07A5F",
                          border: "none",
                          borderRadius: "8px",
                          padding: "4px 12px",
                          fontWeight: 500,
                        }}
                      >
                        {
                          LESSON_TOPICS.find((t) => t.key === activeTopic)
                            ?.label
                        }
                      </Tag>
                    </div>

                    {isLoading ? (
                      <div style={{ textAlign: "center", padding: "80px 0" }}>
                        <Spin size="large" />
                        <div
                          style={{
                            marginTop: "16px",
                            color: "#888",
                            fontSize: "14px",
                          }}
                        >
                          Giảng viên AI đang chuẩn bị giáo án...
                        </div>
                      </div>
                    ) : (
                      <div
                        className="markdown-body"
                        style={{ fontSize: "16px" }}
                      >
                        <ReactMarkdown
                          remarkPlugins={[remarkGfm]}
                          rehypePlugins={[rehypeRaw]}
                        >
                          {lessonContent}
                        </ReactMarkdown>
                      </div>
                    )}
                  </Card>

                  {/* Card Trắc nghiệm (Quiz) */}
                  {!isLoading && quizData.length > 0 && (
                    <Card
                      bordered={false}
                      style={{
                        borderRadius: "20px",
                        borderTop: "4px solid #81B29A",
                      }}
                    >
                      <Title
                        level={4}
                        style={{ color: "#3d405b", marginBottom: "24px" }}
                      >
                        📝 Góc ôn tập nhanh
                      </Title>

                      {quizData.map((quiz, index) => (
                        <div
                          key={index}
                          style={{
                            marginBottom: "24px",
                            padding: "16px",
                            background: "#f4f8f6",
                            borderRadius: "12px",
                          }}
                        >
                          <Text
                            strong
                            style={{
                              fontSize: "16px",
                              display: "block",
                              marginBottom: "12px",
                            }}
                          >
                            Câu {index + 1}: {quiz.question}
                          </Text>
                          <Radio.Group
                            onChange={(e) =>
                              handleAnswerSelect(index, e.target.value)
                            }
                            value={userAnswers[index]}
                            disabled={quizSubmitted}
                            style={{
                              display: "flex",
                              flexDirection: "column",
                              gap: "10px",
                            }}
                          >
                            {quiz.options.map((option, optIdx) => {
                              const isSelected = userAnswers[index] === option;
                              const isCorrect = option === quiz.correctAnswer;

                              // Logic hiển thị màu sắc khi nộp bài
                              let radioStyle = {};
                              if (quizSubmitted) {
                                if (isCorrect)
                                  radioStyle = {
                                    color: "#52c41a",
                                    fontWeight: 600,
                                  };
                                else if (isSelected && !isCorrect)
                                  radioStyle = {
                                    color: "#ff4d4f",
                                    textDecoration: "line-through",
                                  };
                              }

                              return (
                                <Radio
                                  key={optIdx}
                                  value={option}
                                  style={radioStyle}
                                >
                                  {option}
                                  {quizSubmitted && isCorrect && (
                                    <CheckCircleOutlined
                                      style={{
                                        color: "#52c41a",
                                        marginLeft: "8px",
                                      }}
                                    />
                                  )}
                                  {quizSubmitted &&
                                    isSelected &&
                                    !isCorrect && (
                                      <CloseCircleOutlined
                                        style={{
                                          color: "#ff4d4f",
                                          marginLeft: "8px",
                                        }}
                                      />
                                    )}
                                </Radio>
                              );
                            })}
                          </Radio.Group>

                          {/* Hiển thị giải thích sau khi nộp bài */}
                          {quizSubmitted && (
                            <Alert
                              message={quiz.explanation}
                              type={
                                userAnswers[index] === quiz.correctAnswer
                                  ? "success"
                                  : "error"
                              }
                              showIcon
                              style={{ marginTop: "16px", borderRadius: "8px" }}
                            />
                          )}
                        </div>
                      ))}

                      {!quizSubmitted ? (
                        <Button
                          type="primary"
                          size="large"
                          onClick={submitQuiz}
                          style={{ background: "#81B29A", border: "none" }}
                          block
                        >
                          Nộp bài kiểm tra
                        </Button>
                      ) : (
                        <Button
                          type="default"
                          size="large"
                          onClick={() => fetchAILesson(activeTopic)}
                          block
                          style={{ color: "#E07A5F", borderColor: "#E07A5F" }}
                        >
                          Học bài mới & Làm lại
                        </Button>
                      )}
                    </Card>
                  )}
                </div>

                {/* Khu vực Công cụ (TTS) */}
                <div
                  style={{ flex: "1 1 320px", position: "sticky", top: "88px" }}
                >
                  <Card
                    bordered={false}
                    style={{
                      borderRadius: "20px",
                      background:
                        "linear-gradient(145deg, #ffffff 0%, #fcfbf8 100%)",
                    }}
                  >
                    <Title
                      level={5}
                      style={{
                        color: "#3d405b",
                        marginTop: 0,
                        marginBottom: "16px",
                        fontWeight: 600,
                      }}
                    >
                      <SoundOutlined
                        style={{ color: "#81B29A", marginRight: "8px" }}
                      />
                      Phòng thu phát âm
                    </Title>
                    <Alert
                      message="Copy từ vựng Tây Ban Nha bên trái và dán vào đây để luyện nghe nhé!"
                      type="info"
                      showIcon
                      style={{
                        marginBottom: 20,
                        borderRadius: "12px",
                        backgroundColor: "#F4F8F6",
                        border: "none",
                        color: "#555",
                      }}
                    />
                    <TextArea
                      rows={5}
                      placeholder="Nhập tiếng Tây Ban Nha... (VD: Hola, ¿cómo estás?)"
                      value={customTextToSpeech}
                      onChange={(e) => setCustomTextToSpeech(e.target.value)}
                      style={{
                        marginBottom: "20px",
                        fontSize: "15px",
                        borderRadius: "12px",
                        padding: "12px",
                        borderColor: "#E5E5E5",
                        boxShadow: "inset 0 2px 4px rgba(0,0,0,0.02)",
                      }}
                    />
                    <Button
                      type="primary"
                      size="large"
                      block
                      icon={<SoundOutlined />}
                      loading={isPlaying}
                      onClick={() => playAudio(customTextToSpeech)}
                      style={{
                        background: "#81B29A",
                        boxShadow: "0 4px 14px rgba(129, 178, 154, 0.4)",
                        border: "none",
                        fontWeight: 600,
                        fontSize: "15px",
                      }}
                    >
                      Phát âm Audio
                    </Button>
                  </Card>
                </div>
              </div>
            </Content>
          </Layout>
        </Layout>
      </Layout>
    </ConfigProvider>
  );
};

export default App;
