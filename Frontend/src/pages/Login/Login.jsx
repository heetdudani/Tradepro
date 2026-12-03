import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import toast from "react-hot-toast";
import { useAuthStore, BASE_IP } from "../../store/authStore";
import { Loader2 } from "lucide-react";

const loginSchema = z.object({
  uid: z.string().min(1, "UID is required"),
  password: z.string().min(1, "Password is required"),
  port: z.enum(["8000", "8800"], {
    required_error: "Please select a port",
  }),
});

export default function Login() {
  const navigate = useNavigate();
  const login = useAuthStore((state) => state.login);

  const [isLoading, setIsLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data) => {
    setIsLoading(true);

    try {
      // Selected port na login endpoint par request
      const endpoint = `http://${BASE_IP}:${data.port}/login/`;

      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          uid: data.uid,
          pass: data.password,
        }),
      });

      const result = await response.json();

      if (result.status === "Successfull") {
        // Backend thi aaveli details pass kari
        login(
          {
            uid: result.UID || data.uid,
            name: result.UserName || "Trader",
            balance: result.balance ?? 0,
          },
          data.port
        );

        toast.success(`Welcome, ${result.UserName || data.uid}!`);
        setIsLoading(false);
        navigate("/dashboard");
      } else {
        toast.error(result.msg || "Invalid Credentials");
        setIsLoading(false);
      }
    } catch (error) {
      console.error("Login API Error:", error);
      toast.error(`Login Failed: Could not connect to port ${data.port}`);
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4 relative">
      <div className="w-full max-w-md bg-card border border-slate-700 rounded-xl shadow-2xl p-8 relative z-10">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-primary tracking-wide mb-2">
            TradePro
          </h1>
          <p className="text-slate-400">Algorithmic Trading Platform</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">
              UID
            </label>
            <input
              type="text"
              disabled={isLoading}
              placeholder="Enter UID"
              className={`w-full bg-background border ${errors.uid ? "border-loss" : "border-slate-600"} rounded-lg px-4 py-2 text-white focus:outline-none focus:border-primary disabled:opacity-50`}
              {...register("uid")}
            />
            {errors.uid && (
              <p className="text-loss text-xs mt-1">{errors.uid.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">
              Password
            </label>
            <input
              type="password"
              disabled={isLoading}
              placeholder="Enter Password"
              className={`w-full bg-background border ${errors.password ? "border-loss" : "border-slate-600"} rounded-lg px-4 py-2 text-white focus:outline-none focus:border-primary disabled:opacity-50`}
              {...register("password")}
            />
            {errors.password && (
              <p className="text-loss text-xs mt-1">
                {errors.password.message}
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Select Port
            </label>
            <div className="flex gap-6">
              <label className="flex items-center gap-2 text-slate-300 cursor-pointer hover:text-white transition-colors">
                <input
                  type="radio"
                  value="8000"
                  disabled={isLoading}
                  className="w-4 h-4 text-primary bg-background border-slate-600 focus:ring-primary focus:ring-2 cursor-pointer"
                  {...register("port")}
                />
                Port 8000
              </label>
              <label className="flex items-center gap-2 text-slate-300 cursor-pointer hover:text-white transition-colors">
                <input
                  type="radio"
                  value="8800"
                  disabled={isLoading}
                  className="w-4 h-4 text-primary bg-background border-slate-600 focus:ring-primary focus:ring-2 cursor-pointer"
                  {...register("port")}
                />
                Port 8800
              </label>
            </div>
            {errors.port && (
              <p className="text-loss text-xs mt-1">{errors.port.message}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-primary hover:bg-blue-600 text-white font-medium py-2.5 rounded-lg transition-colors flex items-center justify-center disabled:opacity-70 mt-2"
          >
            {isLoading ? (
              <>
                <Loader2 className="animate-spin mr-2" size={20} />
                Connecting...
              </>
            ) : (
              "Login"
            )}
          </button>
        </form>
      </div>
    </div>
  );
}