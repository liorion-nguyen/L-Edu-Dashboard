import { checkLogin } from "@/api/readtime";
import { StyleBoxAvatarUser, StyleBoxInBoxUser, StyleBoxUser, StyleBoxUserDisplay, StyleImgLeft, StyleNameUser } from "@/app/style-mui";
import { localStorageConfig } from "@/config";
import { UserActions } from "@/redux/user";
import { Skeleton } from "@mui/material";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useDispatch } from "react-redux";

const AVATAR_PLACEHOLDER = "/Images/admin/avatar_preview.png";

export default function MenuUser() {
    const dispatch = useDispatch();
    const [user, setUser] = useState<any>(null);
    const router = useRouter();

    const handleInvalidSession = () => {
        localStorage.removeItem(localStorageConfig.accessToken);
        localStorage.removeItem(localStorageConfig.refreshToken);
        router.push("/Login");
    };

    useEffect(() => {
        const handleCheckCookie = async () => {
            const userInfo = await checkLogin();
            if (!userInfo) {
                handleInvalidSession();
                return;
            }

            dispatch(UserActions.setUser(userInfo));
            setUser(userInfo);
        };
        handleCheckCookie();
    }, []);

    const avatarSrc = user?.avatar ?? user?.avatarUrl ?? user?.image ?? AVATAR_PLACEHOLDER;

    return (
        <>
            <StyleBoxUser>
                <StyleBoxUserDisplay>
                    <StyleBoxInBoxUser>
                        {user ? (
                            <>
                                <StyleBoxAvatarUser>
                                    <StyleImgLeft
                                        src={avatarSrc}
                                        alt=""
                                        style={{ objectFit: "cover", borderRadius: "50%" }}
                                    />
                                </StyleBoxAvatarUser>
                                <StyleNameUser>
                                    {user.fullName}
                                    {user.role && (
                                        <span
                                            style={{
                                                marginLeft: 8,
                                                padding: "2px 8px",
                                                borderRadius: 999,
                                                border: "1px solid rgba(35,50,85,0.2)",
                                                fontSize: 12,
                                                fontWeight: 500,
                                                color: "rgba(35,50,85,0.8)",
                                                backgroundColor: "rgba(35,50,85,0.04)",
                                            }}
                                        >
                                            {user.role}
                                        </span>
                                    )}
                                </StyleNameUser>
                            </>
                        ) : (
                            <>
                                <Skeleton variant="circular" width={50} height={50} />
                                <Skeleton width={100} height={50} />
                            </>
                        )}
                    </StyleBoxInBoxUser>
                </StyleBoxUserDisplay>
            </StyleBoxUser>
        </>
    );
}