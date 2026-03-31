"use client";
import { checkLogin } from "@/api/readtime";
import { Request } from "@/api/request";
import SimpleSnackbar from "@/components/snackbar";
import { localStorageConfig } from "@/config";
import { Grid } from "@mui/material";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  StyleAllInput,
  StyleBoxAgree,
  StyleBoxMain,
  StyleBoxRight,
  StyleBoxSubmit,
  StyleBoxTitle,
  StyleCircularProgress,
  StyleForm,
  StyleGridLeft,
  StyleGridRight,
  StyleH3Title,
  StyleIcon,
  StyleImgLeft,
  StyleImgLeftTitle,
  StyleInputSubmit,
  StyleInputText,
  StyleLogo,
  StyleMain,
  StylePAgree,
} from "./style-mui";

interface account {
  email: string;
  password: string;
  agree: boolean;
}
interface notify {
  open: boolean;
  message: string;
  severity: string;
}

export default function Login() {
  const [submit, setSubmit] = useState(false);
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  async function Auth(request: account) {
    const res = await Request.post("/auth/login", request);
    return res;
  }
  useEffect(() => {
    const handleLoginCheck = async () => {
      try {
        const loggedIn = await checkLogin();
        setLoading(false);
        if (loggedIn) {
          router.push("/Overview")
          return;
        }
      } catch (error) {
        console.error('Error checking login status:', error);
      }
    };
    handleLoginCheck();
  }, []);

  const [account, setAccount] = useState<account>({ email: "", password: "", agree: false });
  const [notify, setNotify] = useState<notify>({
    open: false,
    message: "",
    severity: "",
  });
  const Login = async () => {
    const error = [];
    if (!account.agree) {
      setNotify({
        open: true,
        message: "Vui lòng đồng ý với điều khoản!",
        severity: "error",
      });
      error.push('isChecked');
    }
    if (account.password.length < 5) {
      setNotify({
        open: true,
        message: "Vui lòng nhập mật khẩu lớn hơn 5 kí tự !",
        severity: "error",
      });
      error.push('pass')

    }
    if (account.email.length < 7) {
      setNotify({
        open: true,
        message: "Vui lòng nhập email lớn hơn 6 kí tự !",
        severity: "error",
      });
      error.push('email')
    }
    if (error.length > 0) {
      return;
    }
    try {
      setSubmit(true);
      const res = await Auth(account);
      const data = res?.data;
      if (data?.access_token) {
        localStorage.setItem(localStorageConfig.accessToken, data.access_token);
        localStorage.setItem(localStorageConfig.refreshToken, data?.refresh_token || '');
        setNotify({
          open: true,
          message: "Đăng nhập thành công",
          severity: "success",
        });
        setTimeout(() => {
          router.push("/Overview");
        }, 500);
      } else {
        setSubmit(false);
        setNotify({
          open: true,
          message: "Email hoặc mật khẩu không chính xác!",
          severity: "error",
        });
      }
    } catch (error: any) {
      setSubmit(false);
      setNotify({
        open: true,
        message: error?.response?.data?.message || "Đăng nhập thất bại!",
        severity: "error",
      });
    }
  };


  return (
    <>
      <SpeedInsights />
      <StyleBoxMain>
        <StyleMain>
          <SimpleSnackbar notify={notify} setNotify={setNotify} />
          <Grid container>
            <StyleGridLeft item md={7} sm={5} xs={true}>
              <StyleImgLeftTitle src="/Images/login/bg_left.png" />
            </StyleGridLeft>
            <StyleGridRight item md={5} sm={7} xs={12}>
              <StyleBoxRight>
                <StyleLogo>
                  <StyleImgLeft src="/Images/login/Logo.png" />
                </StyleLogo>
                <StyleBoxTitle>
                  <StyleH3Title>Login Form</StyleH3Title>
                </StyleBoxTitle>
                <StyleForm>
                  <StyleAllInput>
                    <StyleInputText
                      placeholder="Enter Email *"
                      name="email"
                      value={account.email}
                      onChange={(e) => {setAccount((prevUser) => ({ ...prevUser, email: e.target.value}))}}
                    />
                    <StyleInputText
                      placeholder="Enter Password *"
                      name="password"
                      value={account.password}
                      onChange={(e) => {setAccount((prevUser) => ({ ...prevUser, password: e.target.value}))}}
                    />
                  </StyleAllInput>
                  <StyleBoxAgree>
                    <input type="checkbox" checked={account.agree} onChange={() => {setAccount((prevUser) => ({ ...prevUser, agree: !account.agree}))}} />
                    <StylePAgree>Agree to Lms terms</StylePAgree>
                  </StyleBoxAgree>
                  <StyleBoxSubmit onClick={Login}>
                    <StyleInputSubmit>
                      {
                        submit ? <StyleCircularProgress /> :
                          <><StyleIcon>
                            <StyleImgLeft src="/Images/login/icon_login.png" />
                          </StyleIcon>
                            <p>Login</p></>
                      }
                    </StyleInputSubmit>
                  </StyleBoxSubmit>
                </StyleForm>
              </StyleBoxRight>
            </StyleGridRight>
          </Grid>
        </StyleMain>
      </StyleBoxMain>
    </>
  );
}
