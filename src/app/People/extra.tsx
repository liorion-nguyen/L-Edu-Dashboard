"use client"
import { useEffect, useState } from "react";
import { StyleBoxBtn, StyleBoxContact, StyleBoxContent, StyleBtnDelete, StyleBtnEdit, StyleMainContent, StyleTitleContent, StyleTitleDetailStu } from "./style-mui";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import { useDispatch, useSelector } from "react-redux";
import { LinearProgress } from "@mui/material";
import { ModalActions } from "@/redux/modal";
import ModalPeople from "./modal.people";
import { DetailPanel } from "../_components/DetailPanel";

type detailStuType = { title: string; content: any; }
export default function PeopleExtra(props: { people: string }) {
    var title = props.people;
    const dispatch = useDispatch();
    const [detailStu, SetDetailStu] = useState<detailStuType[]>([]);

    const peopleData = useSelector((state: any) => state.people.data);
    useEffect(() => {
        if (peopleData) {
            SetDetailStu([
                {
                    title: "ref id",
                    content: peopleData.id
                },
                {
                    title: "first name",
                    content: peopleData.fullName.split(' ')[0]
                },
                {
                    title: "last name",
                    content: peopleData.fullName.split(' ').slice(1).join(' ')
                },
                {
                    title: "gender",
                    content: peopleData.gender
                },
                {
                    title: "email",
                    content: peopleData.email
                },
                {
                    title: "address",
                    content: peopleData.address || "Null"
                },
                {
                    title: "department",
                    content: peopleData.department
                },
                {
                    title: "class",
                    content: peopleData.class
                },
                {
                    title: "date Created",
                    content: peopleData.createdAt
                },
                {
                    title: title === "Student" ? "student status" : "teacher status",
                    content: peopleData.isActive ? "ACTIVE" : "INACTIVE"
                },
            ]);
        }
    }, [peopleData]);

    const handleOpen = () => dispatch(ModalActions.setModal(true));
    return (
        <>
            <DetailPanel
                title={<StyleTitleDetailStu>{title === "Student" ? "Student Details" : "Teacher Details"}</StyleTitleDetailStu>}
                actions={
                    <StyleBoxBtn>
                        <StyleBtnEdit
                            onClick={handleOpen}
                            variant="outlined"
                            disabled={peopleData ? false : true}
                            startIcon={<EditOutlinedIcon fontSize="small" />}
                        >
                            EDIT
                        </StyleBtnEdit>
                        <StyleBtnDelete
                            variant="outlined"
                            disabled={peopleData ? false : true}
                            startIcon={<DeleteOutlineIcon fontSize="small" />}
                        >
                            DELETE
                        </StyleBtnDelete>
                    </StyleBoxBtn>
                }
            >
                {detailStu && detailStu.length > 0 ? (
                    <StyleBoxContact>
                        {detailStu.map((student, index) => (
                            <StyleBoxContent key={index}>
                                <StyleTitleContent>{student.title}</StyleTitleContent>
                                <StyleMainContent color={(student.title === "email" || student.title === "address") ? "#7FBDE4" : (student.title === "student status" ? (student.content === "ACTIVE" ? "#84DE88" : "#F62B2B") : "rgb(35,50,85,0.8)")}>{student.content}</StyleMainContent>
                            </StyleBoxContent>
                        ))}
                    </StyleBoxContact>
                ) : (
                    <LinearProgress color="inherit" />
                )}
            </DetailPanel>
            <ModalPeople people={title} />
        </>
    );
}