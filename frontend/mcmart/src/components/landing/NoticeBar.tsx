interface NoticeBarProps {
  text: string;
}

const NoticeBar = ({ text }: NoticeBarProps) => {
  if (!text) return null;
  return (
    <div className="w-full bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-400 text-amber-950 text-center py-2 px-3 text-sm font-bold tracking-wide">
      {text}
    </div>
  );
};

export default NoticeBar;
