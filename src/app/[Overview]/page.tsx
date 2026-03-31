"use client"
import Header from "@/components/header";
import MenuUser from "@/components/menuUser/page";
import NavLeft from "@/components/navleft";
import HeaderPhone from "@/components/SizePhone/header";
import { DisplayActions } from "@/redux/display";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { HeaderActionProvider } from "../_components/HeaderActionContext";
import CategoryExtra from "../Category/extra";
import CategoryMain from "../Category/main";
import ChatAiExtra from "../ChatAi/extra";
import ChatAiMain from "../ChatAi/main";
import ClassExtra from "../Class/extra";
import ClassMain from "../Class/main";
import ContactExtra from "../Contact/extra";
import ContactMain from "../Contact/main";
import ContentExtra from "../Content/extra";
import ContentMain from "../Content/main";
import CourseExtra from "../Course/extra";
import CourseMain from "../Course/main";
import ExamExtra from "../Exam/extra";
import ExamMain from "../Exam/main";
import FooterExtra from "../Footer/extra";
import FooterMain from "../Footer/main";
import LinkedAppExtra from "../LinkedApp/extra";
import LinkedAppMain from "../LinkedApp/main";
import { StyleMain } from "../Login/style-mui";
import MessageExtra from "../Message/extra";
import MessageMain from "../Message/main";
import PeopleExtra from "../People/extra";
import PeopleMain from "../People/main";
import ReviewExtra from "../Review/extra";
import ReviewMain from "../Review/main";
import SessionExtra from "../Session/extra";
import SessionMain from "../Session/main";
import { StyleComponent, StyleGridLeft, StyleGridRight, StyleGridUserNotification } from "../style-mui";
import UserExtra from "../User/extra";
import UserMain from "../User/main";
import OverviewExtra from "./extra";
import OverviewMain from "./main";

export default function Overview({ params }: any) {
    const dispatch = useDispatch();

    const elementRef = useRef<HTMLDivElement | null>(null);
    const [elementWidth, setElementWidth] = useState<number>(() =>
        typeof window !== "undefined" ? window.innerWidth : 1200
    );

    const updateWidth = () => {
        if (elementRef.current) {
            setElementWidth(elementRef.current.clientWidth);
        }
    };

    useLayoutEffect(() => {
        updateWidth();
    }, []);

    useEffect(() => {
        window.addEventListener("resize", updateWidth);
        return () => window.removeEventListener("resize", updateWidth);
    }, []);

    const pathname = usePathname();
    const width = useSelector((state: any) => state.display.width);
    const getScreenSize = () => {
        const width = document.documentElement.clientWidth;

        if (width < 576) {
            return 'xs';
        } else if (width < 768) {
            return 'sm';
        } else if (width < 992) {
            return 'md';
        } else if (width < 1200) {
            return 'lg';
        } else {
            return 'xl';
        }
    };
    useEffect(() => {
        if (typeof window !== 'undefined') {
            dispatch(DisplayActions.setWidth(getScreenSize()));
        }
    }, [typeof window !== 'undefined' ? document.documentElement.clientWidth : null])
    return (
        <>
            <SpeedInsights />
            <HeaderActionProvider>
                <StyleComponent>
                    <StyleMain>
                        <StyleGridUserNotification container spacing={2}>
                            <StyleGridRight item sm={8.75} xs={12} ref={elementRef}>
                                <Header value={elementWidth} />
                                {width === "xs" && pathname !== "/ChatAi" && <HeaderPhone />}
                                {pathname === "/Student" && <PeopleMain people="Student" />}
                                {pathname === "/Teacher" && <PeopleMain people="Teacher" />}
                                {pathname === "/Class" && <ClassMain />}
                                {pathname === "/Session" && <SessionMain />}
                                {pathname === "/ChatAi" && <ChatAiMain />}
                                {pathname === "/User" && <UserMain />}
                                {pathname === "/Review" && <ReviewMain />}
                                {(pathname === "/Overview") && <OverviewMain />}
                                {pathname === "/Course" && <CourseMain />}
                                {pathname === "/Category" && <CategoryMain />}
                                {pathname === "/Exam" && <ExamMain />}
                                {pathname === "/LinkedApp" && <LinkedAppMain />}
                                {pathname === "/Contact" && <ContactMain />}
                                {pathname === "/Content" && <ContentMain />}
                                {pathname === "/Footer" && <FooterMain />}
                                {pathname === "/Message" && <MessageMain />}
                                <NavLeft />
                            </StyleGridRight>
                            <StyleGridLeft item sm={3} xs={12}>
                                {width !== "xs" && <MenuUser />}
                                {pathname === "/Student" && width !== "xs" && <PeopleExtra people="Student" />}
                                {pathname === "/Teacher" && width !== "xs" && <PeopleExtra people="Teacher" />}
                                {pathname === "/ChatAi" && width !== "xs" && <ChatAiExtra />}
                                {pathname === "/Class" && width !== "xs" && <ClassExtra />}
                                {pathname === "/Session" && width !== "xs" && <SessionExtra />}
                                {pathname === "/User" && width !== "xs" && <UserExtra />}
                                {pathname === "/Overview" && width !== "xs" && <OverviewExtra />}
                                {pathname === "/Category" && width !== "xs" && <CategoryExtra />}
                                {pathname === "/Exam" && width !== "xs" && <ExamExtra />}
                                {pathname === "/Course" && width !== "xs" && <CourseExtra />}
                                {pathname === "/LinkedApp" && width !== "xs" && <LinkedAppExtra />}
                                {pathname === "/Contact" && width !== "xs" && <ContactExtra />}
                                {pathname === "/Content" && width !== "xs" && <ContentExtra />}
                                {pathname === "/Footer" && width !== "xs" && <FooterExtra />}
                                {pathname === "/Message" && width !== "xs" && <MessageExtra />}
                                {pathname === "/Review" && width !== "xs" && <ReviewExtra />}
                            </StyleGridLeft>
                        </StyleGridUserNotification>
                    </StyleMain >

                </StyleComponent>
            </HeaderActionProvider>
        </>
    );
}