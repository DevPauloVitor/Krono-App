export default function Button(props: { children?: any; onClick?: () => void; disabled?: boolean; className?: string }) {

    return (
        <button
        class={`w-full h-12 flex gap-2 px-4 rounded-md justify-start items-center hover:bg-slate-700 transition-colors duration-300 ${props.disabled ? 'opacity-50 cursor-not-allowed' : ''} ${props.className ?? ''}`}
        onClick={props.onClick}
        disabled={props.disabled}>
            {props.children}
        </button>
    )
}
