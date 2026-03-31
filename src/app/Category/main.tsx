"use client";
import { Box, Button, Drawer, FormControl, Grid, InputLabel, LinearProgress, MenuItem, Select, TextField } from "@mui/material";
import { DataGrid, GridColDef } from "@mui/x-data-grid";
import { useCallback, useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Request } from "@/api/request";
import { PeopleActions } from "@/redux/people";
import { StyleBoxBtnHandle, StyleButtonCreate } from "../People/style-mui";
import { ManagementShell } from "../_components/ManagementShell";
import { ManagementFilter } from "../_components/ManagementFilter";
import { ManagementTableCard } from "../_components/ManagementTableCard";
import CategoryExtra from "./extra";
import ModalCategory from "./modal.category";
import { ModalActions } from "@/redux/modal";
import { StatusTag } from "../_components/StatusTag";
import { useHeaderAction } from "../_components/HeaderActionContext";

export default function CategoryMain() {
    const dispatch = useDispatch();
    const width = useSelector((state: any) => state.display.width);
    const [rows, setRows] = useState<any[]>([]);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(true);
    const [pageSize, setPageSize] = useState(10);
    const [page, setPage] = useState(0);
    const [filterExpanded, setFilterExpanded] = useState(true);
    const [search, setSearch] = useState("");
    const [activeFilter, setActiveFilter] = useState<"" | "true" | "false">("");
    const [filterVersion, setFilterVersion] = useState(0);
    const [modeDrawer, setModeDrawer] = useState(false);

    const fetchCategories = useCallback(async () => {
        setLoading(true);
        try {
            const params = new URLSearchParams();
            params.set("page", String(page + 1));
            params.set("limit", String(pageSize));
            if (search.trim()) params.set("search", search.trim());
            if (activeFilter) params.set("isActive", activeFilter);

            const res = await Request.get(`/dashboard/categories?${params.toString()}`);
            const list = res?.data ?? [];
            const totalCount = res?.total ?? list.length;
            const mapped = (Array.isArray(list) ? list : []).map((c: any) => ({
                id: c._id || c.id,
                name: c.name || "",
                description: c.description || "",
                icon: c.icon,
                color: c.color,
                courseCount: c.courseCount ?? 0,
                isActive: Boolean(c.isActive),
                order: c.order ?? 0,
                updatedAt: c.updatedAt,
            }));
            setRows(mapped);
            setTotal(totalCount);
            if (mapped.length > 0) dispatch(PeopleActions.setPeople(mapped[0]));
        } catch {
            setRows([]);
            setTotal(0);
        } finally {
            setLoading(false);
        }
    }, [page, pageSize, search, activeFilter, dispatch]);

    useEffect(() => {
        fetchCategories();
    }, [fetchCategories, filterVersion]);

    const columns: GridColDef[] = [
        { field: "name", headerName: "Tên danh mục", flex: 1, minWidth: 160 },
        { field: "description", headerName: "Mô tả", width: 220 },
        { field: "courseCount", headerName: "Số khóa", width: 90 },
        { field: "isActive", headerName: "Trạng thái", width: 130, renderCell: (p) => <StatusTag value={Boolean(p.value)} /> },
        { field: "order", headerName: "Order", width: 80 },
    ];

    const handleShowDetail = (id: string, row?: any) => {
        setModeDrawer(true);
        const found = row ?? rows.find((r) => r.id === id);
        if (found) dispatch(PeopleActions.setPeople(found));
    };

    useHeaderAction({
        label: width !== "xs" ? "+ Danh mục mới" : "CREATE",
        onClick: () => dispatch(ModalActions.setModal({ categoryMode: "add" })),
    });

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
                                    placeholder="Tìm theo tên, mô tả..."
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                />
                            </Grid>
                            <Grid item sm={6} md={4} xs={12}>
                                <FormControl fullWidth size="small">
                                    <InputLabel>Trạng thái</InputLabel>
                                    <Select
                                        value={activeFilter}
                                        label="Trạng thái"
                                        onChange={(e) => setActiveFilter(e.target.value as any)}
                                    >
                                        <MenuItem value="">Tất cả</MenuItem>
                                        <MenuItem value="true">ACTIVE</MenuItem>
                                        <MenuItem value="false">INACTIVE</MenuItem>
                                    </Select>
                                </FormControl>
                            </Grid>
                        </>
                    }
                    actions={
                        <Button
                            variant="outlined"
                            size="small"
                            onClick={() => {
                                setPage(0);
                                setFilterVersion((v) => v + 1);
                            }}
                        >
                            ÁP DỤNG BỘ LỌC
                        </Button>
                    }
                />
            }
        >
            {!loading && rows.length > 0 ? (
                <ManagementTableCard>
                    <DataGrid
                        onRowClick={(e: any) => handleShowDetail(e.id, e.row)}
                        rows={rows}
                        columns={columns}
                        rowCount={total}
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
                <Box sx={{ p: 3, textAlign: "center", color: "text.secondary" }}>Chưa có danh mục nào.</Box>
            )}

            {width === "xs" && (
                <Drawer open={modeDrawer} onClose={() => setModeDrawer(false)}>
                    <Box role="presentation">
                        <CategoryExtra />
                    </Box>
                </Drawer>
            )}

            <ModalCategory onSuccess={() => setFilterVersion((v) => v + 1)} />
        </ManagementShell>
    );
}
