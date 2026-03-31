import { useEffect, useState } from "react";
import ChatBox from "./theme";
import { checkLogin } from "@/api/readtime";
import { LinearProgress } from "@mui/material";
import { useSelector } from "react-redux";
import { Request } from "@/api/request";

export default function ChatAiMain() {
    const [loading, setLoading] = useState(true);
    const [messages, setMessages] = useState<any[]>([]);
    const [author, setAuthor] = useState<any>(null);
    const [audiences, setAudiences] = useState<any>(null);
    const [basicinformation, setBasicinformation] = useState<any>();
    const userInfo = useSelector((state: any) => state.user.data);
    const BoxChat = useSelector((state: any) => state.message.choose);

    useEffect(() => {
        const fetchData = async () => {
            const uid = userInfo?._id || userInfo?.id;
            setAuthor({
                id: uid,
                name: userInfo?.fullName,
                avt: userInfo?.avatar,
            });

            setAudiences({
                id: 'liorionAi',
                name: BoxChat?.name || 'Chat',
                avt: BoxChat?.avatar || '/Images/chat/logo-page/icon_logo.png',
            });

            setBasicinformation({
                theme: BoxChat?.theme || '',
                emotional: BoxChat?.emotional || '😮',
                nickname: {
                    author: '',
                    audiences: '',
                }
            });

            try {
                const roomId = BoxChat?._id || BoxChat?.id;
                const res = await Request.get(`/message/search?chatRoomId=${roomId}&page=0&limit=100`);
                const datafake = res?.data?.data ?? res?.data ?? res;
                const list = Array.isArray(datafake) ? datafake : [];
                const mapped = list.map((item: any) => ({
                    id: item._id || item.id,
                    content: item.content || item.message,
                    createAt: item.createdAt,
                    emoji: item.emoji || [],
                    creator: (item.senderId || item.userId) === uid,
                    reply: item.reply,
                    userId: item.senderId || item.userId
                }));
                setMessages(mapped);
            } catch {
                setMessages([]);
            }
            setLoading(false);
        };
        if (BoxChat && userInfo) {
            fetchData();
        } else if (userInfo) {
            setMessages([]);
            setAuthor({
                id: userInfo.id,
                name: userInfo.fullName,
                avt: userInfo.avatar,
            })
            setAudiences({
                id: 'liorionAi',
                name: 'ChatBox AI',
                avt: '/Images/chat/logo-page/icon_logo.png',
            })
            setBasicinformation({
                theme: "radial-gradient(circle at center 75%, rgb(85, 208, 255) 0%, rgb(117, 151, 215) 33%, rgb(255, 159, 179) 66%, rgb(255, 159, 179) 99%)",
                emotional: "😮",
                nickname: {
                    author: '',
                    audiences: '',
                }
            })
            setLoading(false);
        }
    }, [BoxChat, userInfo])

    return loading ? <LinearProgress sx={{ width: "100%" }} /> : (
        <ChatBox
            messages={messages}
            author={author}
            audiences={audiences}
            basicinformation={basicinformation}
        />
    );

}