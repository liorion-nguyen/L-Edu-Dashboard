import Image from "next/image";
import { StyleInpSearch, StyleRowGap20 } from "../style-mui";
import { StyleColumnGap20, StyleColumnGap5, StyleDetailChat, StyleExtraAvater, StyleExtraContent, StyleExtraLi, StyleExtraName, StyleExtraTitle, StyleIconLogo, StyleNewChat, StyleRowGap10, StyleSearchChat } from "./style-mui";
import { useEffect, useState } from "react";
import { Request } from "@/api/request";
import { useDispatch, useSelector } from "react-redux";
import { Box, Button, CircularProgress, Menu, MenuItem, Skeleton } from "@mui/material";
import { MessageActions } from "@/redux/chat";
import EditNoteIcon from '@mui/icons-material/EditNote';

type UserData = {
    id: string;
    fullName: string;
    avatar: any;
};

export default function ChatAiExtra() {
    const dispatch = useDispatch();
    const [boxChat, setBoxChat] = useState<any>(null);
    const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(false);
    const [dataSearch, setDataSearch] = useState<UserData[]>([]);
    const user = useSelector((state: any) => state.user.data);
    const idBoxChat = useSelector((state: any) => state.message.choose);
    useEffect(() => {
        const fetchData = async (id: string) => {
            try {
                const res = await Request.get(`/chat-room/search?page=1&limit=20&UserIdJoin=${id}`);
                const list = res?.data?.data ?? res?.data ?? [];
                const mapped = (Array.isArray(list) ? list : []).map((room: any) => {
                    const contactUser = (room.membersId || []).map((memberId: string) => ({
                        userId: memberId,
                        nickName: memberId
                    }));
                    return {
                        ...room,
                        id: room._id || room.id,
                        name: room.name || 'Chat',
                        contactUser: contactUser.length ? contactUser : [{ userId: id, nickName: 'Chat' }]
                    };
                });
                setBoxChat(mapped);
            } catch {
                setBoxChat([]);
            }
        };
        if (user) {
            const userId = user._id || user.id;
            if (userId) fetchData(userId);
        }
    }, [user, idBoxChat])

    const handleClick = async (box: any) => {
        dispatch(MessageActions.SetChoose(box));
    }

    const handleNewchat = () => {
        dispatch(MessageActions.SetChoose(null))
    }


    useEffect(() => {
        const handler = setTimeout(() => {
            setDebouncedSearchTerm(search);
        }, 400);

        return () => {
            clearTimeout(handler);
        };
    }, [search]);

    useEffect(() => {
        if (debouncedSearchTerm) {
            handleSearch(debouncedSearchTerm);
        }
    }, [debouncedSearchTerm]);

    const handleSearch = (content: string) => {
        const fetch = async () => {
            try {
                const res = await Request.get(`/users/search?page=1&limit=10&search=${encodeURIComponent(content)}`);
                const list = res?.data ?? [];
                const arr = Array.isArray(list) ? list : [];
                setDataSearch(arr.map((item: any) => ({ ...item, id: item._id || item.id })));
            } catch {
                setDataSearch([]);
            }
            setLoading(false);
        };
        if (content != "") {
            setLoading(true);
            fetch();
        }
    }

    const handleCheckBoxChat = async (id: string) => {
        const currentId = user?._id || user?.id;
        if (!currentId) return;
        try {
            const res = await Request.get(`/chat-room/search?page=1&limit=50&UserIdJoin=${currentId}`);
            const list = res?.data?.data ?? res?.data ?? [];
            const existing = Array.isArray(list) ? list.find((r: any) => (r.membersId || []).includes(id)) : null;
            if (existing) {
                dispatch(MessageActions.SetChoose({
                    id: existing._id || existing.id,
                    name: existing.name,
                    contactUser: (existing.membersId || []).map((mid: string) => ({ userId: mid, nickName: mid }))
                }));
            } else {
                const createRes = await Request.post('/chat-room', { name: 'Chat', membersId: [currentId, id] });
                const room = createRes?.data ?? createRes;
                dispatch(MessageActions.SetChoose({
                    id: room._id || room.id,
                    name: room.name || 'Chat',
                    contactUser: (room.membersId || []).map((mid: string) => ({ userId: mid, nickName: mid }))
                }));
            }
            setSearch('');
        } catch {
            setSearch('');
        }
    }
    
    return (
        <StyleDetailChat>
            <StyleColumnGap20>
                <StyleExtraTitle>Đoạn chat</StyleExtraTitle>
                <StyleSearchChat className="search">
                    <img src="/Images/admin/icon_search.svg" />
                    <StyleInpSearch type="text" placeholder="Search..." value={search} onChange={(e: any) => { setSearch(e.target.value); if (e.target.value == "") setDataSearch([]) }} />
                    {search &&
                        <Box
                            sx={{
                                background: "white",
                                position: 'absolute',
                                top: '120%',
                                width: '100%',
                                height: 'auto',
                                left: '0',
                                padding: '10px',
                                borderRadius: '0 0 20px 20px',
                                boxShadow: '0 5px 12px 5px #e2e2e2',
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                gap: '20px'
                            }}
                        >
                            {
                                loading ? (
                                    <CircularProgress />
                                ) : (
                                    dataSearch && Array.isArray(dataSearch) && dataSearch.length > 0 ? (
                                        dataSearch.map((data: any, index: number) => (
                                            <StyleExtraLi key={index} onClick={() => handleCheckBoxChat(data.id)}>
                                                <StyleRowGap10>
                                                    <StyleExtraAvater src="/Images/chat/logo-page/icon_logo.png" />
                                                    <StyleColumnGap5>
                                                        <StyleExtraName>{data.fullName}</StyleExtraName>
                                                    </StyleColumnGap5>
                                                </StyleRowGap10>
                                            </StyleExtraLi>
                                        ))
                                    ) : (
                                        <p>No results were found!</p>
                                    )
                                )
                            }
                            <Button variant="outlined" onClick={() => setSearch("")}>Close</Button>
                        </Box>}
                </StyleSearchChat>
                <ul>
                    {boxChat && Array.isArray(boxChat) ? (
                        boxChat.map((box: any, index: number) => (
                            <StyleExtraLi key={index} onClick={() => handleClick(box)}
                                sx={{
                                    background: idBoxChat && idBoxChat.id === box.id ? "#e5e3e3" : "",
                                    borderRadius: '8px'
                                }}
                            >
                                <StyleRowGap10>
                                    <StyleExtraAvater src="/Images/chat/logo-page/icon_logo.png" />
                                    <StyleColumnGap5>
                                        <StyleExtraName>{box.name}</StyleExtraName>
                                        {/* <StyleExtraContent>You: {box.message} {box.time}</StyleExtraContent> */}
                                    </StyleColumnGap5>
                                </StyleRowGap10>
                            </StyleExtraLi>
                        ))
                    ) : (
                        Array.from({ length: 3 }).map((_, index) => (
                            <StyleExtraLi key={index}>
                                <StyleRowGap10>
                                    <Skeleton variant="circular" width={50} height={50} />
                                    <Skeleton width={300} height={50} />
                                </StyleRowGap10>
                            </StyleExtraLi>
                        ))
                    )}
                </ul>
            </StyleColumnGap20>
            <StyleNewChat
                onClick={handleNewchat}
            >
                <StyleRowGap10>
                    <StyleIconLogo src="/Images/chat/logo-page/icon_logo.png" />
                    <StyleExtraName>New chat</StyleExtraName>
                </StyleRowGap10>
                <EditNoteIcon />
            </StyleNewChat>
        </StyleDetailChat>
    );
}