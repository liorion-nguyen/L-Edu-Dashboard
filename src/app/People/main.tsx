"use client"
import { Box } from "@mui/system";
import { useEffect, useMemo, useRef, useState } from "react";
import { Box as MuiBox, Drawer, FormControl, Grid, LinearProgress, MenuItem, Select, TextField } from "@mui/material";
import { DataGrid, GridColDef, GridValueGetterParams } from '@mui/x-data-grid';
import { Request } from "@/api/request";
import { useDispatch, useSelector } from "react-redux";
import { PeopleActions } from "@/redux/people";
import { ModalActions } from "@/redux/modal";
import PeopleExtra from "./extra";
import { usePathname } from "next/navigation";
import { ManagementShell } from "../_components/ManagementShell";
import { ManagementFilter } from "../_components/ManagementFilter";
import { ManagementTableCard } from "../_components/ManagementTableCard";
import { useHeaderAction } from "../_components/HeaderActionContext";

type detailStuType = { title: string; content: any; }
interface PersonData {
    id: string;
    fullName: string;
    gender: string;
    class: string;
    department: string;
}
export default function PeopleMain(props: { people: string }) {
    var title = props.people;
    const [detailStu, SetDetailStu] = useState<detailStuType[]>([]);
    const elementRef = useRef<HTMLDivElement | null>(null);
    const [elementWidth, setElementWidth] = useState<number | 1000>(1000);
    const [rows, setRows] = useState<PersonData[]>([]);
    const [loading, setLoading] = useState(true);
    const [pageSize, setPageSize] = useState(10);
    const [page, setPage] = useState(0);
    const dispatch = useDispatch();
    const [modeDrawer, setModeDrawer] = useState(false);
    useEffect(() => {
        const fetchData = async () => {
            try {
                const role = title === "Student" ? "STUDENT" : "TEACHER";
                const res = await Request.get(`/dashboard/users?page=1&limit=100&role=${role}`);
                const dataFake = res?.data ?? [];
                setLoading(false);
                if (dataFake && dataFake.length > 0) {
                    const newData: PersonData[] = dataFake.map((item: any) => ({
                        id: item._id || item.id,
                        fullName: item.fullName || '',
                        gender: item.gender || '-',
                        class: '-',
                        department: '-'
                    }));
                    setRows(newData);
                    dispatch(PeopleActions.setPeople(newData[0]));
                } else {
                    setRows([]);
                }
            } catch (error) {
                setLoading(false);
                setRows([]);
            }
        };
        fetchData();
    }, [title]);

    const handleShowStudent = (id: string) => {
        setModeDrawer(true);
        console.log(modeDrawer);

        if (rows && rows.length > 0) {
            const findStu = rows.filter((student: any) => student.id === id);
            if (findStu.length > 0) {
                const student = findStu[0];
                dispatch(PeopleActions.setPeople(student));
            } else {
                console.log("Không tìm thấy sinh viên với id:", id);
            }
        } else {
            console.log("Không có dữ liệu sinh viên để tìm kiếm");
        }
    }

    useEffect(() => {
        if (elementRef.current) {
            setElementWidth(elementRef.current.clientWidth);
        }
    }, []);

    const [filterExpanded, setFilterExpanded] = useState(true);
    const [search, setSearch] = useState('');
    const [genderFilter, setGenderFilter] = useState('');

    const columns: GridColDef[] = [
        {
            field: 'id',
            headerName: 'Ref ID',
        },
        {
            field: 'fullName',
            headerName: 'Full Name',
        },
        {
            field: 'gender',
            headerName: 'Gender',
        },
        {
            field: 'class',
            headerName: 'Class',
        },
        {
            field: 'department',
            headerName: 'Department',
            sortable: false,
        },
    ];
    const width = useSelector((state: any) => state.display.width);

    const toggleDrawer = (newOpen: boolean) => () => {
        setModeDrawer(newOpen);
    };
    const pathname = usePathname();

    useHeaderAction({
        label: width !== "xs" ? (title === "Student" ? "+ Thêm học viên" : "+ Thêm giảng viên") : "CREATE",
        onClick: () => dispatch(ModalActions.setModal(true)),
    });
    
    const filteredRows = rows.filter((r) => {
        const matchesSearch = !search.trim() || String(r.fullName || '').toLowerCase().includes(search.trim().toLowerCase());
        const matchesGender = !genderFilter || String(r.gender || '').toLowerCase() === genderFilter;
        return matchesSearch && matchesGender;
    });

    const pagedRows = useMemo(() => {
        const start = page * pageSize;
        return filteredRows.slice(start, start + pageSize);
    }, [filteredRows, page, pageSize]);

    return (
        <ManagementShell
            filter={
                <ManagementFilter
                    expanded={filterExpanded}
                    onToggle={() => setFilterExpanded((e) => !e)}
                    title="Thu gọn bộ lọc"
                    fields={
                        <>
                            <Grid item sm={6} md={4} xs={12}>
                                <TextField
                                    fullWidth
                                    size="small"
                                    label="Từ khóa"
                                    placeholder="Tìm theo họ tên..."
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                />
                            </Grid>
                            <Grid item sm={6} md={4} xs={12}>
                                <FormControl fullWidth size="small">
                                    <Select
                                        value={genderFilter}
                                        onChange={(e) => setGenderFilter(String(e.target.value))}
                                        displayEmpty
                                        inputProps={{ 'aria-label': 'Gender' }}
                                    >
                                        <MenuItem value="">
                                            <em>Giới tính</em>
                                        </MenuItem>
                                        <MenuItem value="male">Nam</MenuItem>
                                        <MenuItem value="female">Nữ</MenuItem>
                                        <MenuItem value="other">Khác</MenuItem>
                                    </Select>
                                </FormControl>
                            </Grid>
                        </>
                    }
                />
            }
        >
            {!loading && filteredRows.length > 0 ? (
                <ManagementTableCard>
                    <DataGrid
                        onRowClick={(e: any) => handleShowStudent(e.id)}
                        rows={pagedRows}
                        columns={columns}
                        rowCount={filteredRows.length}
                        paginationMode="server"
                        paginationModel={{ page, pageSize }}
                        onPaginationModelChange={(model) => { setPage(model.page); setPageSize(model.pageSize); }}
                        pageSizeOptions={[5, 10, 25, 50]}
                        disableRowSelectionOnClick
                    />
                </ManagementTableCard>
            ) : loading ? (
                <LinearProgress />
            ) : (
                <MuiBox sx={{ p: 3, textAlign: "center", color: "text.secondary" }}>
                    Không có dữ liệu phù hợp bộ lọc.
                </MuiBox>
            )}
            {width === "xs" && (
                <Drawer open={modeDrawer} onClose={toggleDrawer(false)}>
                    <Box role="presentation">
                        <PeopleExtra people={pathname.substring(1)} />
                    </Box>
                </Drawer>
            )}
        </ManagementShell>
    );
}