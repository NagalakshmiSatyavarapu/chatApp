import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { AuthContext } from "./AuthContext";
import toast from "react-hot-toast";

export const ChatContext = createContext();

export const ChatProvider = ({ children }) => {
  const [messages, setMessages] = useState([]);
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [unseenMessages, setUnseenMessages] = useState({});

  const { socket, axios, authUser } = useContext(AuthContext);

  // Fetch users from server and log the result for debugging
  const getUsers = useCallback(async () => {
    try {
      if (!axios) {
        console.warn("getUsers: axios not ready yet");
        return;
      }
      console.log("getUsers: requesting /api/messages/users");
      const { data } = await axios.get("/api/messages/users");
      console.log("getUsers response:", data);
      if (data.success) {
        // If backend returns current user too, filter them out here
        const allUsers = data.users || [];
        const filtered = allUsers.filter((u) => String(u._id) !== String(authUser?._id));
        setUsers(filtered);
        setUnseenMessages(data.unseenMessages || {});
      } else {
        setUsers([]);
        setUnseenMessages({});
        console.warn("getUsers: success=false", data.message);
      }
    } catch (error) {
      console.error("getUsers error:", error);
      toast.error(error.message || "Failed to fetch users");
    }
  }, [axios, authUser]);

  const getMessages = useCallback(
    async (userId) => {
      try {
        if (!axios || !userId) return;
        const { data } = await axios.get(`/api/messages/${userId}`);
        if (data.success) setMessages(data.messages || []);
        else setMessages([]);
      } catch (error) {
        console.error("getMessages error:", error);
        toast.error(error.message);
      }
    },
    [axios]
  );

  const sendMessage = async (messageData) => {
    try {
      if (!selectedUser?._id) {
        toast.error("Select a user first");
        return;
      }
      const { data } = await axios.post(`/api/messages/send/${selectedUser._id}`, messageData);
      if (data.success) {
        setMessages((prev) => [...prev, data.newMessage]);
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      console.error("sendMessage error:", error);
      toast.error(error.message);
    }
  };

  // socket listener
  useEffect(() => {
    if (!socket) {
      console.log("ChatProvider: socket not available yet");
      return;
    }
    const handleNewMessage = async (newMessage) => {
      try {
        console.log("socket newMessage payload:", newMessage);
        if (selectedUser && newMessage.senderId === selectedUser._id) {
          newMessage.seen = true;
          setMessages((prev) => [...prev, newMessage]);
          try {
            await axios.put(`/api/messages/mark/${newMessage._id}`);
          } catch (err) {
            console.warn("mark single message failed:", err.message);
          }
        } else {
          setUnseenMessages((prev = {}) => {
            const prevCount = prev[newMessage.senderId] || 0;
            return { ...prev, [newMessage.senderId]: prevCount + 1 };
          });
        }
      } catch (err) {
        console.error("handleNewMessage error:", err);
      }
    };

    socket.on("newMessage", handleNewMessage);
    return () => {
      socket.off("newMessage", handleNewMessage);
    };
  }, [socket, selectedUser, axios]);

  // when selectedUser changes -> load messages and mark unseen locally + server mark-all
  useEffect(() => {
    if (!selectedUser) {
      setMessages([]);
      return;
    }
    getMessages(selectedUser._id);
    setUnseenMessages((prev = {}) => {
      const copy = { ...prev };
      if (copy[selectedUser._id]) delete copy[selectedUser._id];
      return copy;
    });

    (async () => {
      try {
        await axios.put(`/api/messages/mark-all/${selectedUser._id}`);
      } catch (err) {
        console.warn("mark-all failed:", err.message);
      }
    })();
  }, [selectedUser, getMessages, axios]);

  // run getUsers when axios/authUser/socket change (important after login)
  useEffect(() => {
    // small delay to allow axios.defaults.headers to be set by AuthProvider
    const t = setTimeout(() => {
      getUsers();
    }, 100); // 100ms is enough usually; keeps race conditions lower
    return () => clearTimeout(t);
  }, [getUsers, socket, authUser]);

  const value = {
    messages,
    users,
    selectedUser,
    getUsers,
    getMessages,
    setMessages,
    sendMessage,
    setSelectedUser,
    unseenMessages,
    setUnseenMessages,
  };

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
};
