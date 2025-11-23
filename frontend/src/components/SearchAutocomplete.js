import React, { useEffect, useState, useRef } from "react";
import axios from "axios";
import { TextField, Paper, List, ListItem, ListItemText, InputAdornment, IconButton, Box } from "@mui/material";
import SearchIcon from '@mui/icons-material/Search';
import ClearIcon from '@mui/icons-material/Clear';

export default function SearchAutocomplete({ placeholder = "Search products...", onSearch, apiUrl }) {
  const API = apiUrl || process.env.REACT_APP_API_URL;
  const [allNames, setAllNames] = useState([]);
  const [value, setValue] = useState("");
  const [open, setOpen] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [highlight, setHighlight] = useState(-1);
  const inputRef = useRef(null);

  useEffect(() => {
    let mounted = true;
    async function loadNames() {
      try {
        const res = await axios.get(`${API}/items?limit=500`);
        if (!mounted) return;
        const names = (res.data || []).map(it => (it.name || "").trim()).filter(Boolean);
        const unique = Array.from(new Map(names.map(n => [n.toLowerCase(), n])).values());
        setAllNames(unique);
      } catch (e) {
        console.error("SearchAutocomplete: failed to load items list", e);
        setAllNames([]);
      }
    }
    loadNames();
    return () => { mounted = false; };
  }, [API]);

  useEffect(() => {
    const q = value.trim();
    if (!q) {
      setSuggestions([]);
      setOpen(false);
      setHighlight(-1);
      return;
    }
    const lower = q.toLowerCase();
    const prefix = [];
    const contains = [];
    for (const name of allNames) {
      const l = name.toLowerCase();
      if (l.startsWith(lower)) prefix.push(name);
      else if (l.includes(lower)) contains.push(name);
      if (prefix.length >= 6) break;
    }
    const list = prefix.concat(contains).slice(0, 6);
    setSuggestions(list);
    setOpen(list.length > 0);
    setHighlight(list.length > 0 ? 0 : -1);
  }, [value, allNames]);

  const acceptSuggestion = (s) => {
    setValue(s);
    setOpen(false);
    setHighlight(-1);
    commitSearch(s);
    if (inputRef.current) inputRef.current.focus();
  };

  const commitSearch = (term) => {
    const q = (term || "").trim();
    if (typeof onSearch === "function") onSearch(q);
  };

  const handleKeyDown = (e) => {
    if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      if (suggestions.length > 0) {
        setOpen(true);
        setHighlight(0);
        e.preventDefault();
      }
      return;
    }

    if (open) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setHighlight(prev => Math.min(prev + 1, suggestions.length - 1));
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setHighlight(prev => Math.max(prev - 1, 0));
        return;
      }
      if (e.key === "Escape") {
        setOpen(false);
        setHighlight(-1);
        return;
      }
      if (e.key === "Tab" || e.key === "Enter") {
        if (highlight >= 0 && suggestions[highlight]) {
          e.preventDefault();
          acceptSuggestion(suggestions[highlight]);
        } else if (e.key === "Enter") {
          e.preventDefault();
          commitSearch(value);
        }
      }
    } else {
      if (e.key === "Enter") {
        e.preventDefault();
        commitSearch(value);
      }
    }
  };

  return (
    <Box sx={{ position: "relative", width: "100%" }}>
      <TextField
        inputRef={inputRef}
        fullWidth
        placeholder={placeholder}
        value={value}
        onChange={e => {
          const v = e.target.value;
          setValue(v);
          if (typeof onSearch === "function" && v.trim() === "") {
            onSearch('');
          }
        }}
        onKeyDown={handleKeyDown}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onFocus={() => { if (suggestions.length > 0) setOpen(true); }}
        size="small"
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <SearchIcon color="action" />
            </InputAdornment>
          ),
          endAdornment: value && (
            <InputAdornment position="end">
              <IconButton size="small" onClick={() => { setValue(""); onSearch(""); inputRef.current.focus(); }}>
                <ClearIcon fontSize="small" />
              </IconButton>
            </InputAdornment>
          ),
          sx: {
            bgcolor: 'background.paper',
            borderRadius: 2,
            '& fieldset': { border: 'none' },
            boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
          }
        }}
      />

      {open && suggestions.length > 0 && (
        <Paper
          elevation={4}
          sx={{
            position: "absolute",
            left: 0,
            right: 0,
            mt: 1,
            zIndex: 9999,
            borderRadius: 2,
            overflow: 'hidden'
          }}
        >
          <List dense disablePadding>
            {suggestions.map((s, idx) => (
              <ListItem
                key={s + idx}
                button
                selected={idx === highlight}
                onClick={() => acceptSuggestion(s)}
                onMouseEnter={() => setHighlight(idx)}
                sx={{
                  '&.Mui-selected': { bgcolor: 'primary.light', color: 'primary.contrastText' },
                  '&.Mui-selected:hover': { bgcolor: 'primary.main' }
                }}
              >
                <ListItemText primary={
                  <span>
                    {s.toLowerCase().indexOf(value.toLowerCase()) >= 0 ? (
                      <>
                        {s.substring(0, s.toLowerCase().indexOf(value.toLowerCase()))}
                        <strong>{s.substring(s.toLowerCase().indexOf(value.toLowerCase()), s.toLowerCase().indexOf(value.toLowerCase()) + value.length)}</strong>
                        {s.substring(s.toLowerCase().indexOf(value.toLowerCase()) + value.length)}
                      </>
                    ) : s}
                  </span>
                } />
              </ListItem>
            ))}
          </List>
        </Paper>
      )}
    </Box>
  );
}